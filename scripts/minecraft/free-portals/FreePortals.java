package com.kvitkovyi;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.bukkit.Axis;
import org.bukkit.Bukkit;
import org.bukkit.Material;
import org.bukkit.World;
import org.bukkit.block.Block;
import org.bukkit.block.BlockFace;
import org.bukkit.block.BlockState;
import org.bukkit.block.data.Orientable;
import org.bukkit.entity.Entity;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.block.BlockIgniteEvent;
import org.bukkit.event.world.PortalCreateEvent;
import org.bukkit.plugin.java.JavaPlugin;

// Fire inside any closed flat frame becomes a Nether portal. Plain rectangles
// of obsidian are still lit by the game itself, before this gets a look.
public final class FreePortals extends JavaPlugin implements Listener {
    private static final Set<Material> OBSIDIAN = EnumSet.of(Material.OBSIDIAN, Material.CRYING_OBSIDIAN);
    private final Set<Material> frame = EnumSet.copyOf(OBSIDIAN);
    private int maxSize;
    private int minObsidian;

    @Override
    public void onEnable() {
        saveDefaultConfig();
        maxSize = getConfig().getInt("max-size", 21);
        minObsidian = getConfig().getInt("min-obsidian", 10);
        for (String name : getConfig().getStringList("decor")) {
            Material material = Material.matchMaterial(name);
            if (material == null || !material.isBlock() || material.isAir()) getLogger().warning("Невідомий блок у decor: " + name);
            else frame.add(material);
        }
        getServer().getPluginManager().registerEvents(this, this);
    }

    @EventHandler(priority = EventPriority.MONITOR, ignoreCancelled = true)
    public void onIgnite(BlockIgniteEvent event) {
        Block block = event.getBlock();
        if (block.getWorld().getEnvironment() == World.Environment.THE_END) return;
        Entity by = event.getIgnitingEntity();
        // The fire itself is placed after this event.
        Bukkit.getScheduler().runTask(this, () -> {
            if (!isFire(block)) return;
            if (!light(block, Axis.X, by)) light(block, Axis.Z, by);
        });
    }

    private boolean light(Block start, Axis axis, Entity by) {
        BlockFace side = axis == Axis.X ? BlockFace.EAST : BlockFace.SOUTH;
        BlockFace[] around = {BlockFace.DOWN, BlockFace.UP, side, side.getOppositeFace()};
        Set<Block> inside = new HashSet<>(Set.of(start));
        Set<Block> border = new HashSet<>();
        ArrayDeque<Block> queue = new ArrayDeque<>(inside);
        int minX = start.getX(), maxX = minX, minY = start.getY(), maxY = minY, minZ = start.getZ(), maxZ = minZ;
        while (!queue.isEmpty()) {
            Block cell = queue.poll();
            for (BlockFace face : around) {
                int x = cell.getX() + face.getModX(), z = cell.getZ() + face.getModZ();
                if (!cell.getWorld().isChunkLoaded(x >> 4, z >> 4)) return false;
                Block next = cell.getRelative(face);
                if (inside.contains(next)) continue;
                if (frame.contains(next.getType())) {
                    border.add(next);
                    continue;
                }
                if (!next.getType().isAir() && !isFire(next)) return false;
                minX = Math.min(minX, x);
                maxX = Math.max(maxX, x);
                minY = Math.min(minY, next.getY());
                maxY = Math.max(maxY, next.getY());
                minZ = Math.min(minZ, z);
                maxZ = Math.max(maxZ, z);
                if (Math.max(maxX - minX, maxZ - minZ) >= maxSize || maxY - minY >= maxSize) return false;
                inside.add(next);
                queue.add(next);
            }
        }
        // Nobody fits through a portal one block high.
        if (maxY == minY) return false;
        long obsidian = border.stream().filter(b -> OBSIDIAN.contains(b.getType())).count();
        if (obsidian < Math.min(minObsidian, border.size())) return false;

        Orientable portal = (Orientable) Material.NETHER_PORTAL.createBlockData();
        portal.setAxis(axis);
        List<BlockState> states = new ArrayList<>();
        for (Block block : inside) {
            BlockState state = block.getState();
            state.setBlockData(portal);
            states.add(state);
        }
        // Lets region and world plugins forbid it, as they do for ordinary portals.
        if (!new PortalCreateEvent(states, start.getWorld(), by, PortalCreateEvent.CreateReason.FIRE).callEvent()) return true;
        states.forEach(state -> state.update(true, false));
        return true;
    }

    private static boolean isFire(Block block) {
        return block.getType() == Material.FIRE || block.getType() == Material.SOUL_FIRE;
    }
}
