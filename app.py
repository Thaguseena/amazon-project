import json
import uuid
from datetime import datetime, timezone
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory, session


BASE_DIR = Path(__file__).resolve().parent
PRODUCTS_FILE = BASE_DIR / "backend" / "products.json"
SHIPPING_CENTS = (0, 499, 999)

app = Flask(__name__)
app.secret_key = "amazon-clone-local-development-key"


def load_products():
    with PRODUCTS_FILE.open("r", encoding="utf-8") as file:
        return json.load(file)


def get_cart():
    return session.setdefault("cart", {})


@app.route("/")
@app.route("/amazon.html")
def amazon_page():
    return send_from_directory(BASE_DIR, "amazon.html")


@app.route("/checkout.html")
def checkout_page():
    return send_from_directory(BASE_DIR, "checkout.html")


@app.route("/orders.html")
def orders_page():
    return send_from_directory(BASE_DIR, "orders.html")


@app.route("/tracking.html")
def tracking_page():
    return send_from_directory(BASE_DIR, "tracking.html")


@app.route("/<path:filename>")
def static_files(filename):
    return send_from_directory(BASE_DIR, filename)


@app.get("/api/products")
def products():
    query = request.args.get("search", "").strip().lower()
    items = load_products()
    if query:
        items = [
            item for item in items
            if query in item["name"].lower()
            or any(query in keyword.lower() for keyword in item.get("keywords", []))
        ]
    return jsonify(items)


def cart_response():
    products_by_id = {item["id"]: item for item in load_products()}
    cart_items = []
    item_count = 0
    for product_id, quantity in get_cart().items():
        product = products_by_id.get(product_id)
        if product:
            cart_items.append({"product": product, "quantity": quantity})
            item_count += quantity
    return jsonify({"items": cart_items, "itemCount": item_count})


@app.get("/api/cart")
def cart():
    return cart_response()


@app.post("/api/cart")
def add_to_cart():
    data = request.get_json(silent=True) or {}
    product_id = data.get("productId")
    quantity = data.get("quantity", 1)
    if not isinstance(quantity, int) or quantity < 1 or quantity > 10:
        return jsonify({"error": "Quantity must be between 1 and 10"}), 400
    if not any(item["id"] == product_id for item in load_products()):
        return jsonify({"error": "Product not found"}), 404
    cart = get_cart()
    cart[product_id] = cart.get(product_id, 0) + quantity
    session.modified = True
    return cart_response()


@app.patch("/api/cart/<product_id>")
def update_cart(product_id):
    data = request.get_json(silent=True) or {}
    quantity = data.get("quantity")
    cart = get_cart()
    if not isinstance(quantity, int) or quantity < 1 or quantity > 10:
        return jsonify({"error": "Quantity must be between 1 and 10"}), 400
    if product_id not in cart:
        return jsonify({"error": "Cart item not found"}), 404
    cart[product_id] = quantity
    session.modified = True
    return cart_response()


@app.delete("/api/cart/<product_id>")
def remove_from_cart(product_id):
    cart = get_cart()
    if product_id not in cart:
        return jsonify({"error": "Cart item not found"}), 404
    del cart[product_id]
    session.modified = True
    return cart_response()


@app.delete("/api/cart")
def clear_cart():
    session["cart"] = {}
    session.modified = True
    return cart_response()


@app.get("/api/orders")
def orders():
    return jsonify({"orders": session.get("orders", [])})


@app.post("/api/orders")
def place_order():
    cart = get_cart()
    if not cart:
        return jsonify({"error": "Your cart is empty"}), 400

    data = request.get_json(silent=True) or {}
    delivery_options = data.get("deliveryOptions", {})
    if not isinstance(delivery_options, dict):
        return jsonify({"error": "Invalid delivery options"}), 400

    products_by_id = {item["id"]: item for item in load_products()}
    order_items = []
    subtotal_cents = 0
    shipping_cents = 0

    for product_id, quantity in cart.items():
        product = products_by_id.get(product_id)
        if product is None:
            return jsonify({"error": "Cart contains an unknown product"}), 400

        option_index = delivery_options.get(product_id, 0)
        if type(option_index) is not int or not 0 <= option_index < len(SHIPPING_CENTS):
            return jsonify({"error": "Invalid delivery option"}), 400

        item_shipping_cents = SHIPPING_CENTS[option_index]
        subtotal_cents += product["priceCents"] * quantity
        shipping_cents += item_shipping_cents
        order_items.append({
            "product": {
                "id": product["id"],
                "image": product["image"],
                "name": product["name"],
                "priceCents": product["priceCents"],
            },
            "quantity": quantity,
            "shippingCents": item_shipping_cents,
        })

    before_tax_cents = subtotal_cents + shipping_cents
    tax_cents = (before_tax_cents + 5) // 10
    order = {
        "id": str(uuid.uuid4()),
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "items": order_items,
        "subtotalCents": subtotal_cents,
        "shippingCents": shipping_cents,
        "taxCents": tax_cents,
        "totalCents": before_tax_cents + tax_cents,
    }

    session.setdefault("orders", []).insert(0, order)
    session["cart"] = {}
    session.modified = True
    return jsonify({"order": order}), 201


if __name__ == "__main__":
    app.run(debug=True)
