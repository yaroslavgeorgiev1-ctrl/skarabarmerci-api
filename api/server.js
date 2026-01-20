import express from "express";
import cors from "cors";

const app = express();

app.use(express.json());

// Разрешаем запросы с твоего сайта (Netlify/домен)
app.use(
  cors({
    origin: true, // проще на старте (потом можно ужесточить)
  })
);

// ТЕСТ
app.get("/health", (req, res) => res.json({ ok: true }));

// ПРИЁМ ЗАКАЗА
app.post("/order", async (req, res) => {
  try {
    const order = req.body || {};

    const token = process.env.BOT_TOKEN;
    const chatId = process.env.GROUP_CHAT_ID;

    if (!token || !chatId) {
      return res.status(500).json({ ok: false, error: "Missing BOT_TOKEN or GROUP_CHAT_ID" });
    }

    const itemsText = (order.items || [])
      .map((i) => `• ${i.name} × ${i.qty}`)
      .join("\n");

    const msg =
`🆕 НОВЫЙ ЗАКАЗ
📅 ${new Date().toLocaleString("ru-RU")}
📞 Телефон: ${order.phone || "-"}
📍 Адрес: ${order.address || "-"}
🚚 Получение: ${order.receive || "-"}
🏙 Город: ${order.city || "-"}
💳 Оплата: ${order.payment || "-"}
💬 Комментарий: ${order.comment || "-"}

${itemsText}

💶 Товары: ${Number(order.subtotal || 0).toFixed(2)} €
🚗 Доставка: ${Number(order.deliveryFee || 0).toFixed(2)} €
✅ Итого: ${Number(order.total || 0).toFixed(2)} €`;

    // Отправляем в Telegram через HTTP API (без polling вообще)
    const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: msg }),
    });

    if (!tgRes.ok) {
      const t = await tgRes.text();
      return res.status(500).json({ ok: false, error: "Telegram error", details: t });
    }

    return res.json({ ok: true });
  } catch (e) {
    return res.status(500).json({ ok: false, error: "Server error" });
  }
});

const port = process.env.PORT || 3001;
app.listen(port, () => console.log("API listening on", port));