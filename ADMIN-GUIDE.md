# Spices Cafe: Admin Guide

Open the admin panel at **your-website/admin** and log in with your email and password.

## How customers order

Customers add items to their cart on the website (the **Add** button then becomes **− 1 +**, to change how many), then tap **"Order Now on WhatsApp"**. Their order arrives on the cafe's WhatsApp (0317-0078675), already typed out with the items, sizes, extras and total, plus Delivery, Take Away or Dine-in, their name, and for delivery their address and SIM call number (many customers use a different number for WhatsApp). Reply to them on WhatsApp as usual.

The name, address and call number are saved only on the customer's own phone, so next time they are already filled in. They are not stored in the admin panel.

If a dish has a dine-in price, the cart total uses it when the customer chooses Dine-in.

---

## Something ran out (sold out)

1. Go to **Menu Items**.
2. Find the item (use the search box or the category tabs).
3. Flip its switch to **Sold out**. Customers can still see it but can't add it to their cart.
4. To mark only one size as sold out (e.g. X-Large pizza), tap that size's price box.

Flip it back when it's available again.

## Change a price, name or description

**Menu Items** → tap ✏️ on the item → change it → **Save changes**. The website updates straight away.

## Add a photo

1. **Menu Items** → ✏️ on the item.
2. Tap **Take photo** to use the phone camera, or **Upload photo** to pick one from the gallery or computer.
3. You'll see a **preview**, shown exactly like on the menu card. It isn't saved yet.
   - Happy with it? Tap **Use this photo**.
   - Not good? Tap the **✕** (or **Retake**) and take another one.
4. Wait for "Saved. The website is updated."

Tips: take photos in good light, from slightly above, and hold the phone sideways (landscape) because menu cards are wider than tall. Any phone photo works; it's made smaller automatically.

To take a photo off an item, tap **Remove** under the photo and confirm.

## Add a new item

**Menu Items** → **Add new item** → fill in the name, category and price (add more sizes if needed) → **Create item** → then upload a photo.

## Make a deal

1. Go to **Deals** → **Create a deal**.
2. Type the deal name (e.g. "Friday Family Deal") and choose its category.
3. Under **What's in this deal**, search the menu and tap a size to add it (e.g. Zinger Burger, Large Pizza). Use + / − to change how many.
4. Type anything that isn't on the menu in **Also included**, one per line (e.g. "1.5 ltr Coke").
5. Enter the **deal price**. The page shows what the items normally cost and how much the customer saves.
6. Tap **Create deal**, then add a photo if you have one.

To change an existing deal, open it from **Deals** with ✏️.

## Lunch deal / late-night deal (deal hours)

1. Open the deal (**Deals** → ✏️) or create a new one.
2. Under **When is this deal available?** choose **Only at certain times**.
3. Tap a preset (**Lunch** 12 PM – 4 PM, **Dinner** 7 PM – 11 PM, **Late night** 9 PM – 12 AM) or type your own **From** and **Until** times (Pakistan time). Times past midnight work too, e.g. 10 PM – 2 AM.
4. Optional: untick days it doesn't run (e.g. only Fri & Sat).
5. **Save changes**.

The deal moves to the **Happy Hour Deals** section (home page, menu and Deals page). During its hours customers see "Available now · until 4 PM". Outside them it stays visible but greyed out, with its hours, and can't be ordered. If someone's cart still has it after the time ends, the cart asks them to remove it first.
To make it a normal deal again, choose **All day**. You can rename "Happy Hour Deals" under **Categories**.

## Home page showcase (the big photo card at the top)

1. Go to **Home Showcase**.
2. Search for dishes or deals and tap **Add** (up to 8). Use ↑ ↓ to change the order and 🗑 to take one out.
3. Optional: type a short **label** for a slide, e.g. "BESTSELLER" or "LUNCH DEAL". Leave it empty and the site picks one (New launch, Deal…).
4. Choose the **animation** (Fade, Slide or Zoom) and how long each photo stays on screen (**2s, 3s, 4s or 5s**). The preview shows exactly what customers will see.
5. Tap **Save showcase**.

Tips: dishes with a real photo look best here. Sold-out items are skipped automatically until they're back. With no slides, the home page shows the home photo and the newest launch.

## Open / closed

The green **Cafe open** button at the top of the admin panel shows the cafe as open or closed on the website. Customers can still browse and send WhatsApp orders when it's closed.
Opening hours in **Cafe Settings** switch the website between Open and Closed automatically.

## Other settings (Cafe Settings)

| Task | Where |
|---|---|
| Opening hours | Cafe Settings → Opening hours |
| Message strip at the top of the website | Cafe Settings → Announcement bar |
| Phone numbers, WhatsApp number, address, postal code, Google map | Cafe Settings → Contact details |
| Facebook / Instagram links | Cafe Settings → Social media |
| Logo and big home page photo | Cafe Settings → bottom of the page |

## Menu PDF (to print or send to customers)

At the top of **Menu Items** you'll find **Menu PDF**:

- **Download PDF** saves *Spices-Cafe-Menu.pdf* (A4, ready to print or send).
- **View** opens it.
- **Share on WhatsApp** sends the menu link to a customer or group.
- **Copy link** copies **www.spices.cafe/menu.pdf** to paste anywhere (Facebook, Instagram bio, messages).

The PDF is made from the website menu, so it always has today's prices. After changing prices, just download or share it again; the link always shows the latest version.

## Share the app (link and QR code)

On **Menu Items**, below Menu PDF, you'll find **Share the app**. Customers who scan the code or open **www.spices.cafe/install** can add Spices Cafe to their home screen:

- **Print QR** opens an A4 page with the code and the print window. On a computer you can also choose *Save as PDF*.
- **Download QR** saves the same page as a picture, to send to a print shop or post on Facebook, Instagram or WhatsApp Status.
- **Share on WhatsApp** sends the install link to a customer or group.
- **Copy link** copies the link to paste anywhere.
- **View** shows the page customers see.

The code never expires: it keeps working when you change the menu or prices. Customers always have to tap **Install** themselves (on iPhone: Share, then *Add to Home Screen*); no website can install itself.

## Change your password

1. Tap **My Account** in the admin menu. (Only accounts allowed by your website developer see it.)
2. Type your **current password**, then the **new password** twice (at least 8 characters). Tap the 👁 to see what you typed.
3. Tap **Change password**.

You stay logged in on this phone or computer; any other device that was logged in has to log in again with the new password.
Forgot your password? Ask your website developer to set a new one in Supabase (Authentication → Users).

## Tips

- Changes show on the website straight away. If something looks old, refresh the page.
- Never share the admin password.
