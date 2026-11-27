import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { errMsg, CATEGORY_ICONS } from "../api.js";
import { useAuth } from "../AuthContext.jsx";

export default function ProductList() {
  const { user } = useAuth();
  const admin = user.role === "admin";
  const base = admin ? "/admin" : "/farmer";
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");

  const load = () =>
    api.get(admin ? "/products" : "/products/mine").then((r) => setProducts(r.data)).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const remove = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    try { await api.delete(`/products/${id}`); load(); } catch (e) { setError(errMsg(e)); }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="mb-0">{admin ? "All products" : "My products"}</h2>
        {!admin && <Link className="btn btn-success" to="/farmer/products/add">Add product</Link>}
      </div>
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="table-responsive">
        <table className="table table-striped align-middle">
          <thead><tr>
            <th>Product</th><th>Category</th><th>Price</th><th>Qty</th><th>Status</th>{admin && <th>Farmer</th>}<th></th>
          </tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p._id}>
                <td>
                  <div className="d-flex align-items-center gap-2">
                    {p.image ? (
                      <img
                        src={p.image}
                        alt={p.name}
                        className="rounded-2 border"
                        style={{ width: 40, height: 40, objectFit: "cover", flexShrink: 0 }}
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                          if (e.currentTarget.nextSibling) e.currentTarget.nextSibling.style.display = "inline";
                        }}
                      />
                    ) : null}
                    <span
                      style={{
                        fontSize: "1.4rem",
                        display: p.image ? "none" : "inline"
                      }}
                    >
                      {CATEGORY_ICONS[p.category] || "🧺"}
                    </span>
                    <span className="fw-semibold text-dark">{p.name}</span>
                  </div>
                </td>
                <td>{p.category}</td>
                <td>Rs. {p.price}/{p.unit}</td>
                <td>{p.quantity}</td>
                <td>{p.availability}</td>
                {admin && <td>{p.farmer?.name}</td>}
                <td className="text-nowrap">
                  <Link className="btn btn-sm btn-outline-primary me-1" to={`${base}/products/edit/${p._id}`}>Edit</Link>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => remove(p._id)}>Delete</button>
                </td>
              </tr>
            ))}
            {products.length === 0 && <tr><td colSpan="7" className="text-center text-muted">No products yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
