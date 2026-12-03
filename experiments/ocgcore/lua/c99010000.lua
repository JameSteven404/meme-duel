-- Đèn báo. Original demo spell.
local s = self_table
function s.initial_effect(c)
    local effect = Effect.CreateEffect(c)
    effect:SetType(0x10) -- EFFECT_TYPE_ACTIVATE
    effect:SetCode(1002) -- EVENT_FREE_CHAIN
    effect:SetOperation(function(_, player)
        Duel.Damage(1 - player, 300, 0x40) -- REASON_EFFECT
    end)
    c:RegisterEffect(effect)
end
