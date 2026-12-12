import { useEffect, useState } from "react";
import { useAuth } from "./auth-context";
import CartContext from "./cart-context";
import api from "../services/api";

const emptyCart = {
  items: [],
  subtotal: 0,
  grandTotal: 0,
  restaurant: null,
};

function CartProvider({ children }) {
  const { role, sessionRevision, clearAuthentication } = useAuth();
  const [cart, setCart] = useState(emptyCart);
  const [loadedSessionRevision, setLoadedSessionRevision] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (role !== "user" || window.location.pathname === "/login") {
      return undefined;
    }

    let isMounted = true;
    const loadCart = async () => {
      try {
        const response = await api.get("/cart");
        if (isMounted) {
          setCart(response.data.cart || emptyCart);
          setError("");
        }
      } catch (requestError) {
        if (isMounted) {
          setCart(emptyCart);

          if (requestError.response?.status === 401) {
            clearAuthentication();
          } else {
            setError(
              requestError.response?.data?.message ||
                "Unable to load your cart.",
            );
          }
        }
      } finally {
        if (isMounted) {
          setLoadedSessionRevision(sessionRevision);
        }
      }
    };

    loadCart();
    return () => {
      isMounted = false;
    };
  }, [role, sessionRevision]);

  const addItem = async (foodId, quantity = 1, confirmReplace = false) => {
    const response = await api.post("/cart/items", {
      foodId,
      quantity,
      confirmReplace,
    });
    setCart(response.data.cart || emptyCart);
    setError("");
    return response.data.cart;
  };

  const updateQuantity = async (foodId, quantity) => {
    const response = await api.patch(`/cart/items/${foodId}`, { quantity });
    setCart(response.data.cart || emptyCart);
    setError("");
    return response.data.cart;
  };

  const removeItem = async (foodId) => {
    const response = await api.delete(`/cart/items/${foodId}`);
    setCart(response.data.cart || emptyCart);
    setError("");
    return response.data.cart;
  };

  const clearLocalCart = () => {
    setCart(emptyCart);
    setError("");
  };

  const sessionLoaded = loadedSessionRevision === sessionRevision;
  const visibleCart = role === "user" && sessionLoaded ? cart : emptyCart;
  const count = visibleCart.items.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  return (
    <CartContext.Provider
      value={{
        cart: visibleCart,
        count,
        loading: role === "user" && !sessionLoaded,
        error: role === "user" && sessionLoaded ? error : "",
        addItem,
        updateQuantity,
        removeItem,
        clearLocalCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export default CartProvider;
