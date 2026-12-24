using UnityEngine;
using static MemeDuel.G;
using static MemeDuel.Swatch;

namespace MemeDuel
{
    internal sealed partial class CollectionRoom
    {
        // Each view owns its page position. Looking at a sample or an enlarged
        // print never changes which paragraph is visible beside the deck.
        sealed class RulesView
        {
            readonly Rect area, body;
            readonly int headingSize;
            readonly DuelClient.RulesPages pages;

            public RulesView(float x, float y, float width, float height, int headingSize)
            {
                area = R(x, y, width, height);
                body = R(x, y + 44, width, height - 44);
                this.headingSize = headingSize;
                pages = new DuelClient.RulesPages(body.width, body.height);
            }

            public void FirstPage() => pages.at = 0;

            int larger;
            // The height the words need. An effect on one page is set as large as the view allows.
            public float Fit(int id, Entry card, int scale)
            {
                pages.Load(id, card, scale);
                larger = pages.size;
                if (pages.parts.Count > 1) return area.height;
                for (larger = 30; larger > pages.size && Tall(pages.parts[0], larger, body.width) > body.height - 2;) larger--;
                return body.y - area.y + Mathf.Min(body.height, Tall(pages.parts[0], larger, body.width) + 8);
            }

            public void Draw(int id, Entry card, int scale, float down = 0)
            {
                if (Event.current.type == EventType.Layout) return;
                pages.Load(id, card, scale);
                Rect area = this.area, body = this.body;
                area.y += down;
                body.y += down;
                var title = R(area.x, area.y, area.width, 38);
                if (pages.parts.Count > 1)
                {
                    pages.at = Scroll(area, pages.at, pages.parts.Count);
                    pages.at = Page(R(area.xMax - 128, area.y + 1, 128, 35), pages.at, pages.parts.Count);
                    title.width -= 136;
                }
                bool recipe = pages.at >= pages.recipeStart;
                Text(title, recipe ? "Triệu hồi và quy tắc" : card.title,
                    headingSize, recipe ? Sun : Mint, Face.Bold, TextAnchor.MiddleLeft, true, 12);
                // RulesPages already split the localized string with exactly
                // this font, size and rectangle. Do not translate or shrink it.
                Text(body, pages.parts[pages.at], Mathf.Max(larger, pages.size), Ivory,
                    Face.Plain, TextAnchor.UpperLeft, true, 0, true);
            }
        }

        readonly RulesView libraryRules = new RulesView(76, 504, 376, 216, 19);
        readonly RulesView editorRules = new RulesView(76, 448, 280, 240, 17);
        readonly RulesView enlargedRules = new RulesView(758, 372, 588, 340, 22);
        readonly RulesView sampleRules = new RulesView(526, 546, 942, 179, 21);

        void PreviewDetails(Rect image, Rect panel, Entry card)
        {
            var x = image.xMax + 16;
            float width = panel.xMax - 16 - x;
            float unit = image.height / 256;
            Rect Row(float top, float height) => R(x, image.y + top * unit, width, height * unit);

            // The narrow column of the editor gives the clan and the type a line each.
            bool split = isEditor && card.kind == "monster";
            Text(Row(0, split ? 66 : 80), card.Name, isEditor ? 19 : 23, Ivory, Face.Bold, TextAnchor.MiddleLeft, true, 12);
            Text(split ? Row(67, 48) : Row(81, 34), split ? Clans.Line(card, TypeLabel(card)).Replace(" • ", "\n") : Clans.Line(card, TypeLabel(card)), 16, Tone(card), Face.Bold, TextAnchor.MiddleLeft, true, 11, true);
            Text(Row(116, 54), CardStats(card, "\n"), 16, Pale, Face.Bold, TextAnchor.MiddleLeft, true, 11);
            string reason = affinity >= 0 && selected != affinity ? card.Connection(db.cards[affinity]) : null;
            Text(Row(171, 42), (reason ?? card.theme) + " / " + card.role, 15, Ivory, Face.Bold,
                TextAnchor.MiddleLeft, true, 11);
            Text(Row(214, 21), "Tối đa " + card.original.limit + " bản", 14, Pale, Face.Plain, TextAnchor.MiddleLeft, false, 11);
            Text(Row(235, 21), ArtLabel(selected), 14, Sky, Face.Bold, TextAnchor.MiddleLeft, false, 11);

            Border(isEditor ? R(64, 440, 304, 256) : R(64, 496, 400, 232), Night, Rail, 6, 2);
            (isEditor ? editorRules : libraryRules).Draw(selected, card, CurrentReaderScale);
        }
    }
}
