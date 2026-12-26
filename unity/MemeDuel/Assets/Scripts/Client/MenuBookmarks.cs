using System;
using System.Collections.Generic;

namespace MemeDuel
{
    [Serializable]
    internal struct StudyMark
    {
        public string key;
        public int step;
        public StudyMark(string key,int step){this.key=key;this.step=step;}
    }

    internal sealed partial class DuelClient
    {
        // Keep lastLesson/nextExercise as the lobby shortcut for old profiles.
        // The map additionally remembers one position per lesson ID, so a new
        // syllabus order doesn't swap the player's unfinished exercises.
        static int StepFor(Profile data,StudyLesson lesson)
        {
            int step=0;
            if(data.lastLesson==lesson.key)step=data.nextExercise;
            else if(data.bookmarks!=null)
                foreach(var mark in data.bookmarks)if(mark.key==lesson.key){step=mark.step;break;}
            return step>0&&step<=lesson.turns.Length?step:0;
        }

        static void SaveStep(Profile data,string key,int step)
        {
            var marks=new List<StudyMark>();
            // Migrate the previously active lesson lazily on the first switch.
            foreach(var mark in data.bookmarks??Array.Empty<StudyMark>())
                if(mark.key!=key&&mark.key!=data.lastLesson&&mark.step>0&&!string.IsNullOrEmpty(mark.key))marks.Add(mark);
            if(data.lastLesson!=key&&data.nextExercise>0&&!string.IsNullOrEmpty(data.lastLesson))
                marks.Add(new StudyMark(data.lastLesson,data.nextExercise));
            if(step>0)marks.Add(new StudyMark(key,step));
            data.bookmarks=marks.ToArray();
            data.lastLesson=key;
            data.nextExercise=step;
        }

        // Merge only the entries touched by this window. In particular, an
        // audio settings change cannot replace another window's lesson map.
        static StudyMark[] MergeSteps(StudyMark[] before,StudyMark[] mine,StudyMark[] disk)
        {
            before??=Array.Empty<StudyMark>();mine??=Array.Empty<StudyMark>();
            var result=new List<StudyMark>(disk??Array.Empty<StudyMark>());
            foreach(var old in before)if(!Array.Exists(mine,m=>m.key==old.key))result.RemoveAll(m=>m.key==old.key);
            foreach(var now in mine){
                if(Array.Exists(before,m=>m.key==now.key&&m.step==now.step))continue;
                result.RemoveAll(m=>m.key==now.key);
                result.Add(now);
            }
            return result.ToArray();
        }
    }
}
