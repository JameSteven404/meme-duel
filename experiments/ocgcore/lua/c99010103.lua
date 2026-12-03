-- Ét ô ét
local s = self_table

function s.initial_effect(card)
    local response = Effect.CreateEffect(card)
    response:SetType(Rule.activate)
    response:SetCode(Rule.attack)
    response:SetCondition(function(_, player)
        local attacker = Duel.GetAttacker()
        return attacker and attacker:IsControler(1 - player)
    end)
    response:SetOperation(function(_, player)
        Duel.NegateAttack()
        Duel.Damage(1 - player, 500, Rule.effect)
    end)
    card:RegisterEffect(response)
end
