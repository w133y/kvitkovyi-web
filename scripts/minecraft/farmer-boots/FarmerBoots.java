package com.kvitkovyi;

import java.util.List;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import net.kyori.adventure.text.format.TextDecoration;
import org.bukkit.Color;
import org.bukkit.Keyed;
import org.bukkit.Material;
import org.bukkit.NamespacedKey;
import org.bukkit.block.Crafter;
import org.bukkit.event.EventHandler;
import org.bukkit.event.Listener;
import org.bukkit.event.block.Action;
import org.bukkit.event.block.CrafterCraftEvent;
import org.bukkit.event.inventory.PrepareItemCraftEvent;
import org.bukkit.event.player.PlayerInteractEvent;
import org.bukkit.event.player.PlayerJoinEvent;
import org.bukkit.inventory.ItemStack;
import org.bukkit.inventory.Recipe;
import org.bukkit.inventory.ShapelessRecipe;
import org.bukkit.inventory.meta.LeatherArmorMeta;
import org.bukkit.persistence.PersistentDataType;
import org.bukkit.plugin.java.JavaPlugin;

// Leather boots + a hay block = boots that don't trample farmland.
// Build: javac against paper-api, then jar the class with plugin.yml.
public final class FarmerBoots extends JavaPlugin implements Listener {
    private final NamespacedKey key = new NamespacedKey(this, "farmer_boots");

    @Override
    public void onEnable() {
        ShapelessRecipe recipe = new ShapelessRecipe(key, upgrade(new ItemStack(Material.LEATHER_BOOTS)));
        recipe.addIngredient(Material.LEATHER_BOOTS);
        recipe.addIngredient(Material.HAY_BLOCK);
        getServer().addRecipe(recipe, true);
        getServer().getPluginManager().registerEvents(this, this);
        getServer().getOnlinePlayers().forEach(player -> player.discoverRecipe(key));
    }

    @Override
    public void onDisable() {
        getServer().removeRecipe(key, true);
    }

    @EventHandler
    public void onJoin(PlayerJoinEvent event) {
        event.getPlayer().discoverRecipe(key);
    }

    @EventHandler(ignoreCancelled = true)
    public void onTrample(PlayerInteractEvent event) {
        if (event.getAction() != Action.PHYSICAL || event.getClickedBlock() == null) return;
        if (event.getClickedBlock().getType() != Material.FARMLAND) return;
        if (isFarmerBoots(event.getPlayer().getInventory().getBoots())) event.setCancelled(true);
    }

    // The recipe's own result is a new pair: keep the enchantments, wear and
    // name of the boots that went in.
    @EventHandler
    public void onPrepare(PrepareItemCraftEvent event) {
        if (isOurs(event.getRecipe())) event.getInventory().setResult(craft(event.getInventory().getMatrix()));
    }

    @EventHandler(ignoreCancelled = true)
    public void onCrafter(CrafterCraftEvent event) {
        if (!isOurs(event.getRecipe()) || !(event.getBlock().getState(false) instanceof Crafter crafter)) return;
        ItemStack result = craft(crafter.getInventory().getContents());
        if (result == null) event.setCancelled(true);
        else event.setResult(result);
    }

    private boolean isOurs(Recipe recipe) {
        return recipe instanceof Keyed keyed && keyed.getKey().equals(key);
    }

    // null when the boots are farmer's boots already, so no hay is wasted.
    private ItemStack craft(ItemStack[] items) {
        for (ItemStack item : items) {
            if (item != null && item.getType() == Material.LEATHER_BOOTS) return isFarmerBoots(item) ? null : upgrade(item);
        }
        return null;
    }

    private boolean isFarmerBoots(ItemStack item) {
        return item != null && item.getPersistentDataContainer().has(key);
    }

    private ItemStack upgrade(ItemStack boots) {
        ItemStack result = boots.asOne();
        result.editMeta(LeatherArmorMeta.class, meta -> {
            meta.itemName(Component.text("Черевики фермера", NamedTextColor.GREEN));
            meta.lore(List.of(Component.text("Не витоптують грядки", NamedTextColor.GRAY).decoration(TextDecoration.ITALIC, false)));
            meta.setColor(Color.fromRGB(0x7A9A3A));
            meta.getPersistentDataContainer().set(key, PersistentDataType.BOOLEAN, true);
        });
        return result;
    }
}
