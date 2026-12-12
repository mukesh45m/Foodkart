
import AppRoutes from "./AppRoutes";
import AuthProvider from "./context/AuthProvider";
import CartProvider from "./context/CartProvider";


function App() {
    return (
        <AuthProvider>
            <CartProvider>
                
                    <AppRoutes />
                
            </CartProvider>
        </AuthProvider>
    );
}

export default App;
