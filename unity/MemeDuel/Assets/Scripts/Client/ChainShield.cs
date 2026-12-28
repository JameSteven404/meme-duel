namespace MemeDuel
{
    // The core calls a link applied even when all it did was run into a shield that stays whole.
    internal static class ChainShield
    {
        // A link tells its work between the end of the one above it, or the last card played, and its own end.
        // Nothing but shields there means nothing else was done: see hieu_ung_co_pha_chi_lam_nhung_viec_nhat_ky_co_ke.
        // The list may begin after the link was played. Fresh says it had not begun its work by then.
        internal static bool Held(Happening[] all,int end,bool fresh)
        {
            int k=end-1;
            while(k>=0&&all[k].kind=="spared"&&all[k].n==0)k--;
            return k<end-1&&(k<0?fresh:all[k].kind is "activated" or "resolved");
        }
    }
}
