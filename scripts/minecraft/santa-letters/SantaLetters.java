package com.kvitkovyi;

import io.papermc.paper.dialog.Dialog;
import io.papermc.paper.registry.data.dialog.ActionButton;
import io.papermc.paper.registry.data.dialog.DialogBase;
import io.papermc.paper.registry.data.dialog.action.DialogAction;
import io.papermc.paper.registry.data.dialog.body.DialogBody;
import io.papermc.paper.registry.data.dialog.input.DialogInput;
import io.papermc.paper.registry.data.dialog.input.TextDialogInput;
import io.papermc.paper.registry.data.dialog.type.DialogType;
import java.io.File;
import java.io.IOException;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.event.ClickCallback;
import net.kyori.adventure.text.event.ClickEvent;
import net.kyori.adventure.text.event.HoverEvent;
import net.kyori.adventure.text.format.NamedTextColor;
import net.kyori.adventure.text.format.TextDecoration;
import net.kyori.adventure.title.Title;
import org.bukkit.Bukkit;
import org.bukkit.OfflinePlayer;
import org.bukkit.Sound;
import org.bukkit.command.Command;
import org.bukkit.command.CommandSender;
import org.bukkit.configuration.ConfigurationSection;
import org.bukkit.configuration.file.YamlConfiguration;
import org.bukkit.entity.Player;
import org.bukkit.event.EventHandler;
import org.bukkit.event.Listener;
import org.bukkit.event.player.PlayerJoinEvent;
import org.bukkit.plugin.java.JavaPlugin;

// Letters to Santa, readable by operators; the letter window says so.
// Also hands out the New Year flowers.
public final class SantaLetters extends JavaPlugin implements Listener {
    private static final ZoneId KYIV = ZoneId.of("Europe/Kyiv");
    private static final DateTimeFormatter SHOWN = DateTimeFormatter.ofPattern("dd.MM HH:mm");
    private static final int PAGE = 15;

    private LocalDateTime lettersUntil;
    private LocalDateTime giftFrom;
    private LocalDateTime giftUntil;
    private File file;
    private YamlConfiguration data;
    private boolean giftBroken;
    private ArrayDeque<OfflinePlayer> away;

    @Override
    public void onEnable() {
        saveDefaultConfig();
        lettersUntil = LocalDateTime.parse(getConfig().getString("letters-until", ""));
        giftFrom = LocalDateTime.parse(getConfig().getString("gift-from", ""));
        giftUntil = LocalDateTime.parse(getConfig().getString("gift-until", ""));
        file = new File(getDataFolder(), "data.yml");
        data = YamlConfiguration.loadConfiguration(file);
        // 1.0.0 did not keep the text: those players get to write again.
        for (ConfigurationSection letter : letters()) {
            if (!letter.contains("text")) data.set("letters." + letter.getName(), null);
        }
        save();
        getServer().getPluginManager().registerEvents(this, this);
        Bukkit.getScheduler().runTaskTimer(this, this::handOutGifts, 100, 20);
    }

    private static LocalDateTime now() {
        return LocalDateTime.now(KYIV);
    }

    // ---- letters ----

    @EventHandler
    public void onJoin(PlayerJoinEvent event) {
        Player player = event.getPlayer();
        // Late enough not to drown in the join messages.
        Bukkit.getScheduler().runTaskLater(this, () -> {
            if (player.isOnline() && now().isBefore(lettersUntil) && !has("letters", player)) invite(player);
        }, 100);
    }

    private void invite(Player player) {
        player.sendMessage(Component.text("❄ Санта чекає на вашого листа! ", NamedTextColor.AQUA)
            .append(Component.text("[✉ Написати]", NamedTextColor.GOLD, TextDecoration.BOLD)
                .clickEvent(ClickEvent.runCommand("/santa"))
                .hoverEvent(HoverEvent.showText(Component.text("Натисніть, щоб написати листа")))));
    }

    @Override
    public boolean onCommand(CommandSender sender, Command command, String label, String[] args) {
        if (args.length > 0 && args[0].equalsIgnoreCase("list") && sender.hasPermission("santaletters.list")) {
            list(sender, args.length > 1 ? args[1] : "1");
        } else if (args.length > 1 && args[0].equalsIgnoreCase("read") && sender.hasPermission("santaletters.list")) {
            read(sender, args[1]);
        } else if (!(sender instanceof Player player)) {
            sender.sendMessage("З консолі: santa list [сторінка] або santa read <нік>");
        } else if (canWrite(player)) {
            player.showDialog(letter(player, ""));
        }
        return true;
    }

    @Override
    public List<String> onTabComplete(CommandSender sender, Command command, String label, String[] args) {
        if (!sender.hasPermission("santaletters.list")) return List.of();
        if (args.length == 1) return List.of("list", "read");
        if (args.length > 2 || !args[0].equalsIgnoreCase("read")) return List.of();
        return letters().stream().map(s -> s.getString("name", ""))
            .filter(n -> n.toLowerCase().startsWith(args[1].toLowerCase())).toList();
    }

    private boolean canWrite(Player player) {
        if (!now().isBefore(lettersUntil)) {
            player.sendMessage(Component.text("❄ Санта вже поїхав. Пишіть наступного року!", NamedTextColor.AQUA));
            return false;
        }
        if (has("letters", player)) {
            player.sendMessage(Component.text("❄ Ваш лист уже в Санти.", NamedTextColor.AQUA));
            return false;
        }
        return true;
    }

    private Dialog letter(Player player, String draft) {
        ClickCallback.Options once = ClickCallback.Options.builder().uses(1).lifetime(Duration.ofHours(1)).build();
        ActionButton send = ActionButton.create(Component.text("✉ Надіслати", NamedTextColor.GREEN), null, 150,
            DialogAction.customClick((answer, who) -> {
                String text = answer.getText("letter");
                String sign = answer.getText("sign");
                Bukkit.getScheduler().runTask(this, () -> receive(player, text, sign));
            }, once));
        ActionButton later = ActionButton.create(Component.text("Пізніше"), null, 150, null);
        return Dialog.create(factory -> factory.empty()
            .base(DialogBase.builder(Component.text("✉ Лист Санті", NamedTextColor.GOLD))
                .body(List.of(DialogBody.plainMessage(Component.text("Любий Санто!", NamedTextColor.AQUA)),
                    DialogBody.plainMessage(Component.text("Листи читають і помічники Санти - адміни", NamedTextColor.GRAY))))
                .inputs(List.of(
                    DialogInput.text("letter", Component.text("Цього року я був чемний і хочу..."))
                        .width(300).maxLength(600).initial(draft)
                        .multiline(TextDialogInput.MultilineOptions.create(null, 110)).build(),
                    DialogInput.text("sign", Component.text("Підпис"))
                        .width(300).maxLength(40).initial(player.getName()).build()))
                .build())
            .type(DialogType.confirmation(send, later)));
    }

    private void receive(Player player, String text, String sign) {
        if (!player.isOnline() || !canWrite(player)) return;
        if (text == null || text.isBlank() || sign == null || sign.isBlank()) {
            player.sendMessage(Component.text("❄ Санта не прийме порожнього або непідписаного листа.", NamedTextColor.RED));
            player.showDialog(letter(player, text == null ? "" : text));
            return;
        }
        put("letters", player);
        String key = "letters." + player.getUniqueId();
        data.set(key + ".text", cut(text, 600));
        data.set(key + ".sign", cut(sign, 40));
        save();
        player.sendMessage(Component.text("❄ Лист полетів до Санти! З прийдешнім!", NamedTextColor.AQUA));
        player.playSound(player, Sound.BLOCK_NOTE_BLOCK_BELL, 1, 1.4f);
    }

    // The window has its own limits, but a modified client can ignore them.
    private static String cut(String text, int max) {
        return text.length() > max ? text.substring(0, max) : text;
    }

    // Newest first.
    private List<ConfigurationSection> letters() {
        ConfigurationSection letters = data.getConfigurationSection("letters");
        List<ConfigurationSection> all = new ArrayList<>();
        if (letters != null) for (String id : letters.getKeys(false)) all.add(letters.getConfigurationSection(id));
        all.sort(Comparator.comparing((ConfigurationSection s) -> s.getString("time", "")).reversed());
        return all;
    }

    private void read(CommandSender sender, String name) {
        ConfigurationSection s = letters().stream().filter(l -> name.equalsIgnoreCase(l.getString("name"))).findFirst().orElse(null);
        if (s == null) {
            sender.sendMessage(Component.text("Листа від " + name + " немає.", NamedTextColor.RED));
            return;
        }
        sender.sendMessage(Component.text("✉ " + s.getString("name") + ", " + LocalDateTime.parse(s.getString("time", "")).format(SHOWN), NamedTextColor.GOLD)
            .appendNewline().append(Component.text(s.getString("text", ""), NamedTextColor.WHITE))
            .appendNewline().append(Component.text("Підпис: " + s.getString("sign", "-"), NamedTextColor.GRAY, TextDecoration.ITALIC)));
    }

    private void list(CommandSender sender, String pageText) {
        List<ConfigurationSection> all = letters();
        int pages = Math.max(1, (all.size() + PAGE - 1) / PAGE);
        int page = pageText.matches("\\d{1,4}") ? Math.clamp(Integer.parseInt(pageText), 1, pages) : 1;
        sender.sendMessage(Component.text("✉ Листів Санті: " + all.size() + " (сторінка " + page + " з " + pages + ")", NamedTextColor.GOLD));
        for (ConfigurationSection s : all.subList((page - 1) * PAGE, Math.min(page * PAGE, all.size()))) {
            sender.sendMessage(Component.text(LocalDateTime.parse(s.getString("time", "")).format(SHOWN) + "  ", NamedTextColor.GRAY)
                .append(Component.text(s.getString("name", "?"), NamedTextColor.WHITE)
                    .clickEvent(ClickEvent.runCommand("/santa read " + s.getString("name")))
                    .hoverEvent(HoverEvent.showText(Component.text("Прочитати лист")))));
        }
    }

    // ---- New Year flowers ----

    private void handOutGifts() {
        LocalDateTime now = now();
        if (giftBroken || now.isBefore(giftFrom) || !now.isBefore(giftUntil)) return;
        boolean changed = false;
        for (Player player : Bukkit.getOnlinePlayers()) {
            if (has("gifts", player)) {
                // Paid while away: tell them now.
                String told = "gifts." + player.getUniqueId() + ".told";
                if (data.getBoolean(told, true)) continue;
                data.set(told, null);
            } else {
                if (tooNew(player) || !pay(player)) continue;
            }
            changed = true;
            congratulate(player);
        }
        // One absent player a second, so the database is not flooded.
        if (away == null) away = new ArrayDeque<>(awayThisSeason());
        OfflinePlayer next = away.poll();
        if (next != null && !next.isOnline() && !has("gifts", next) && known(next) && pay(next)) {
            data.set("gifts." + next.getUniqueId() + ".told", false);
            changed = true;
        }
        if (changed) save();
    }

    private List<OfflinePlayer> awayThisSeason() {
        // An older config.yml has no such line: then the one inside the jar counts.
        String from = getConfig().getString("gift-season-from");
        if (from == null || from.isBlank()) return List.of();
        long start = LocalDateTime.parse(from).atZone(KYIV).toInstant().toEpochMilli();
        List<OfflinePlayer> found = new ArrayList<>();
        for (OfflinePlayer player : Bukkit.getOfflinePlayers()) {
            if (player.getName() != null && player.getLastSeen() >= start && !tooNew(player) && !has("gifts", player)) found.add(player);
        }
        getLogger().info("Подарунок тим, кого немає в грі: " + found.size());
        return found;
    }

    // SimpleCurrency finds absent players through the same name cache and stays
    // silent when it cannot. Skipped players get the gift when they join.
    private static boolean known(OfflinePlayer player) {
        OfflinePlayer cached = Bukkit.getOfflinePlayerIfCached(player.getName());
        return cached != null && cached.getUniqueId().equals(player.getUniqueId());
    }

    private boolean tooNew(OfflinePlayer player) {
        return getConfig().getBoolean("gift-only-old-players", true)
            && player.getFirstPlayed() >= giftFrom.atZone(KYIV).toInstant().toEpochMilli();
    }

    private boolean pay(OfflinePlayer player) {
        if (giftBroken) return false;
        String command = getConfig().getString("gift-command", "").replace("%player%", player.getName());
        try {
            if (Bukkit.dispatchCommand(Bukkit.getConsoleSender(), command)) {
                put("gifts", player);
                return true;
            }
        } catch (RuntimeException e) {
            getLogger().log(java.util.logging.Level.SEVERE, "Подарунок не видано: " + command, e);
        }
        // Without this a wrong command would fail every second.
        giftBroken = true;
        getLogger().severe("Команда подарунка не працює, видачу зупинено до рестарту: " + command);
        return false;
    }

    private void congratulate(Player player) {
        player.showTitle(Title.title(Component.text("З Новим роком!", NamedTextColor.GOLD),
            Component.text("✿ Подарунок від Квіткового", NamedTextColor.YELLOW)));
        player.sendMessage(Component.text("✿ З Новим роком! " + getConfig().getString("gift-message", ""), NamedTextColor.GOLD));
        player.playSound(player, Sound.ENTITY_FIREWORK_ROCKET_TWINKLE, 1, 1);
    }

    // ---- storage: data.yml, <letters|gifts>.<uuid>.{name,time}, letters also {text,sign} ----

    private boolean has(String kind, OfflinePlayer player) {
        return data.contains(kind + "." + player.getUniqueId());
    }

    private void put(String kind, OfflinePlayer player) {
        String key = kind + "." + player.getUniqueId();
        data.set(key + ".name", player.getName());
        data.set(key + ".time", now().withNano(0).toString());
    }

    private void save() {
        try {
            data.save(file);
        } catch (IOException e) {
            getLogger().log(java.util.logging.Level.SEVERE, "Не вдалося зберегти data.yml", e);
        }
    }
}
