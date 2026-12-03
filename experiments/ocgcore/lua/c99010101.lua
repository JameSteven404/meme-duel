-- Ối dồi ôi
local s = self_table

function s.initial_effect(card)
    for _, event in ipairs({Rule.normalSummon, Rule.flipSummon, Rule.specialSummon}) do
        local burn = Effect.CreateEffect(card)
        burn:SetType(Rule.single | Rule.triggerForced)
        burn:SetCode(event)
        burn:SetOperation(function(_, player)
            Duel.Damage(1 - player, 500, Rule.effect)
        end)
        card:RegisterEffect(burn)
    end
end
