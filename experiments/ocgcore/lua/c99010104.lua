-- Đông như kiến
local s = self_table

function s.initial_effect(card)
    Rule.addTwoMaterialProcedure(card, Rule.xyz, function(material, summoned, player)
        return material:IsFaceup() and material:IsLevel(4) and material:IsCanBeXyzMaterial(summoned, player)
    end, function(summoned, materials)
        Duel.Overlay(summoned, materials)
    end)

    local atk = Effect.CreateEffect(card)
    atk:SetType(Rule.single)
    atk:SetProperty(Rule.singleRange)
    atk:SetRange(Rule.monsterZone)
    atk:SetCode(Rule.updateAttack)
    atk:SetValue(function(effect) return 300 * effect:GetHandler():GetOverlayCount() end)
    card:RegisterEffect(atk)

    local destroy = Effect.CreateEffect(card)
    destroy:SetType(Rule.ignition)
    destroy:SetProperty(Rule.cardTarget)
    destroy:SetRange(Rule.monsterZone)
    destroy:SetCountLimit(1)
    destroy:SetCost(function(effect, player, _, _, _, _, _, _, check)
        local source = effect:GetHandler()
        if check == 0 then return source:CheckRemoveOverlayCard(player, 1, Rule.cost) end
        source:RemoveOverlayCard(player, 1, 1, Rule.cost)
    end)
    destroy:SetTarget(function(_, player, _, _, _, _, _, _, check, nominated)
        local function any() return true end
        if nominated ~= nil then return nominated:IsControler(1 - player) and nominated:IsLocation(Rule.onField) end
        if check == 0 then return Duel.IsExistingTarget(any, player, 0, Rule.onField, 1, nil) end
        Duel.SelectTarget(player, any, player, 0, Rule.onField, 1, 1, nil)
    end)
    destroy:SetOperation(function(effect)
        local target = Duel.GetFirstTarget()
        if target and target:IsRelateToEffect(effect) and target:IsLocation(Rule.onField) then Duel.Destroy(target, Rule.effect) end
    end)
    card:RegisterEffect(destroy)
end
