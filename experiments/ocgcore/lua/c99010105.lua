-- Rep tin nhắn
local s = self_table

function s.initial_effect(card)
    Rule.addTwoMaterialProcedure(card, Rule.link, function(material, summoned, player)
        return material:IsFaceup() and material:IsCanBeLinkMaterial(summoned, player)
    end, function(_, materials)
        Duel.SendtoGrave(materials, Rule.material | Rule.linkMaterial)
    end)

    local draw = Effect.CreateEffect(card)
    draw:SetType(Rule.single | Rule.triggerForced)
    draw:SetCode(Rule.specialSummon)
    draw:SetCondition(function(effect)
        local source = effect:GetHandler()
        return source:IsSummonType(Rule.link) and source:GetMaterial():IsExists(Card.IsSetCard, 1, nil, Rule.aiHoi)
    end)
    draw:SetOperation(function(_, player) Duel.Draw(player, 1, Rule.effect) end)
    card:RegisterEffect(draw)
end
