-- Hóng biến
local s = self_table

local function eligible(card)
    return card:IsType(Rule.monster) and card:IsSetCard(Rule.aiHoi) and card:IsAbleToHand()
end

function s.initial_effect(card)
    local search = Effect.CreateEffect(card)
    search:SetType(Rule.activate)
    search:SetCode(Rule.freeChain)
    search:SetTarget(function(_, player, _, _, _, _, _, _, check)
        if check == 0 then return Duel.IsExistingMatchingCard(eligible, player, Rule.deck, 0, 1, nil) end
    end)
    search:SetOperation(function(_, player)
        local picked = Duel.SelectMatchingCard(player, eligible, player, Rule.deck, 0, 1, 1, nil)
        if #picked > 0 and Duel.SendtoHand(picked, nil, Rule.effect) > 0 then
            Duel.ConfirmCards(1 - player, picked)
        end
    end)
    card:RegisterEffect(search)
end
