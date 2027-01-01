using System;
using System.Collections.Generic;
using UnityEngine;
using static MemeDuel.DuelStage;
using static MemeDuel.StudioModel;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    // What each choice in the decoration room looks like. Every picture is taken of the real thing.
    internal sealed partial class DuelStage
    {
        public const int Tables=0,Stands=1,Rings=2,Prints2D=3;
        const int PhotoW=624,PhotoH=256;
        static readonly Dictionary<string,Texture2D> photos=new Dictionary<string,Texture2D>();
        // The category on show, or −1. One missing picture is taken per frame.
        public int album=-1;
        public static int Choices(int kind)=>kind==Prints2D?FieldCount:StoneArt.Count;
        static string PhotoKey(int kind,int i)=>kind+"/"+(kind==Tables?StoneArt.PictureID(i):i);
        public Texture2D Photo(int kind,int i)=>photos.TryGetValue(PhotoKey(kind,i),out var print)?print:null;
        internal Texture2D ThemePhoto(int kind,int i)
        {
            if(kind<0||kind>Rings||i<0||i>=StoneArt.Count)throw new ArgumentOutOfRangeException();
            var image=Photo(kind,i);
            if(image)return image;
            image=StoneArt.Photo(kind==Tables?"table":kind==Stands?"stand":"ring",i);
            return photos[PhotoKey(kind,i)]=image;
        }
        void FillAlbum()
        {
            for(int i=0;i<Choices(album);i++){
                if(Photo(album,i))continue;
                var print=album==Prints2D?FieldPhoto(i):StoneArt.Photo(album==Tables?"table":album==Stands?"stand":"ring",i);
                if(album==Prints2D)print.Apply(true,true);
                photos[PhotoKey(album,i)]=print;
                return;
            }
        }
        // The caller still has to upload the pixels, so it can change them first.
        Texture2D Photograph(string name,int w,int h,Color back,Action<Camera> pose)
        {
            var shot=new GameObject(name);
            var lens=shot.AddComponent<Camera>();
            var film=RenderTexture.GetTemporary(w,h,24,RenderTextureFormat.ARGB32,RenderTextureReadWrite.sRGB,4);
            var old=RenderTexture.active;
            var print=new Texture2D(w,h,TextureFormat.RGBA32,true){name=name,wrapMode=TextureWrapMode.Clamp};
            try{
                lens.enabled=false;lens.CopyFrom(cam);
                lens.rect=new Rect(0,0,1,1);lens.targetTexture=film;lens.aspect=w/(float)h;
                lens.clearFlags=CameraClearFlags.SolidColor;lens.backgroundColor=back;
                pose(lens);
                lens.Render();
                RenderTexture.active=film;
                print.ReadPixels(new Rect(0,0,w,h),0,0);
                return print;
            }finally{
                RenderTexture.active=old;lens.targetTexture=null;RenderTexture.ReleaseTemporary(film);
                UnityEngine.Object.Destroy(shot);
            }
        }
        static void Frame(Camera lens,Vector3 focus,float distance,float pitch,float turn,float fov)
        {
            var q=Quaternion.Euler(pitch,turn,0);
            lens.fieldOfView=fov;
            lens.transform.SetPositionAndRotation(focus-q*Vector3.forward*distance,q);
        }
        Texture2D FieldPhoto(int style)
        {
            int near=fieldSkin[0],far=fieldSkin[1];
            Dress(style,petKinds[0],petKinds[1],reduced,style);
            try{return Photograph("Field "+style,PhotoW,PhotoH,C(0x04091e),lens=>Frame(lens,new Vector3(0,.2f,-2.9f),21.5f,56,0,20));}
            finally{Dress(near,petKinds[0],petKinds[1],reduced,far);}
        }
    }
}
