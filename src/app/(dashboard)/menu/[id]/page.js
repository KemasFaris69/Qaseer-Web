'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import useFetch from '@/hooks/useFetch';
import useUser from '@/hooks/useUser';
import StatusBadge from '@/components/StatusBadge';
import { Loading, ErrorState, EmptyState } from '@/components/StateView';
import { rp } from '@/lib/format';
import { getHpp } from '@/lib/calc';

export default function MenuDetailPage() {
  const { id } = useParams();
  const { data: menus, setData: setMenus, loading, error, retry } = useFetch('/data/menu.json');
  const { data: ingredients } = useFetch('/data/ingredients.json');
  const { can } = useUser();
  const [ingredientId, setIngredientId] = useState('');
  const [qty, setQty] = useState('');
  const [recipeError, setRecipeError] = useState('');
  const menu = menus?.find((m) => String(m.id) === id);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={retry} />;
  if (!menu) {
    return (
      <EmptyState title="Menu tidak ditemukan">
        <Link href="/menu">Kembali ke daftar menu</Link>
      </EmptyState>
    );
  }

  const hpp = getHpp(menu.recipe);

  const updateMenu = (changes) => setMenus(menus.map((m) => (m.id === menu.id ? { ...m, ...changes } : m)));

  // Tambah bahan ke resep; harga bahan diambil dari harga beli bahan
  const addIngredient = (e) => {
    e.preventDefault();
    const ingredient = ingredients?.find((i) => String(i.id) === ingredientId);
    if (!ingredient) return setRecipeError('Pilih bahan terlebih dahulu.');
    if (!(Number(qty) > 0)) return setRecipeError('Takaran harus lebih dari 0.');
    if (menu.recipe.some((r) => r.ingredient === ingredient.name)) return setRecipeError(`${ingredient.name} sudah ada di resep.`);
    const row = { ingredient: ingredient.name, qty: Number(qty), unit: ingredient.unit, cost: ingredient.cost };
    updateMenu({ recipe: [...menu.recipe, row] });
    setIngredientId('');
    setQty('');
    setRecipeError('');
  };

  const removeIngredient = (name) => updateMenu({ recipe: menu.recipe.filter((r) => r.ingredient !== name) });

  return (
    <>
      <nav aria-label="Breadcrumb" className="small">
        <Link href="/menu">Menu</Link> / <span aria-current="page">{menu.name}</span>
      </nav>

      <div className="page-head">
        <div>
          <h1>{menu.name}</h1>
          <p className="muted">{menu.category}</p>
        </div>
        <StatusBadge status={menu.available ? 'AVAILABLE' : 'OUT'} />
      </div>

      <div className="grid-detail">
        <div className="stack">
          <section className="card" aria-labelledby="info-title">
            <h2 id="info-title">Info menu</h2>
            <dl className="detail-list">
              <dt>Harga jual</dt>
              <dd>{rp(menu.price)}</dd>
              <dt>Deskripsi</dt>
              <dd>{menu.description || '-'}</dd>
            </dl>
            {can('menu:availability') && (
              <label className="check">
                <input type="checkbox" checked={menu.available} onChange={(e) => updateMenu({ available: e.target.checked })} />
                Tersedia di aplikasi kasir
              </label>
            )}
          </section>

          <section className="card" aria-labelledby="recipe-title">
            <h2 id="recipe-title">Resep per porsi</h2>
            {menu.recipe.length === 0 ? (
              <p className="warn-text">Resep belum diisi, stok dan HPP menu ini tidak akan terhitung.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <caption className="sr-only">Bahan dan takaran {menu.name}</caption>
                  <thead>
                    <tr>
                      <th scope="col">Bahan</th>
                      <th scope="col" className="num">Takaran</th>
                      <th scope="col" className="num">Harga / satuan</th>
                      <th scope="col" className="num">Subtotal</th>
                      {can('menu:manage') && (
                        <th scope="col">
                          <span className="sr-only">Aksi</span>
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {menu.recipe.map((r) => (
                      <tr key={r.ingredient}>
                        <td>{r.ingredient}</td>
                        <td className="num">
                          {r.qty} {r.unit}
                        </td>
                        <td className="num">{rp(r.cost)}</td>
                        <td className="num">{rp(r.qty * r.cost)}</td>
                        {can('menu:manage') && (
                          <td>
                            <button type="button" className="btn btn-soft btn-sm" onClick={() => removeIngredient(r.ingredient)}>
                              Hapus<span className="sr-only"> {r.ingredient}</span>
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {can('menu:manage') && (
              <form onSubmit={addIngredient} noValidate className="inline-form">
                <div className="field">
                  <label htmlFor="ingredient">Bahan</label>
                  <select
                    id="ingredient"
                    className="input"
                    value={ingredientId}
                    onChange={(e) => setIngredientId(e.target.value)}
                    aria-describedby={recipeError ? 'recipe-error' : undefined}
                  >
                    <option value="">Pilih bahan</option>
                    {(ingredients ?? []).map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name} ({i.unit})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="qty">Takaran per porsi</label>
                  <input
                    id="qty"
                    type="number"
                    min="0"
                    step="any"
                    className="input"
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    aria-describedby={recipeError ? 'recipe-error' : undefined}
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  Tambah Bahan
                </button>
                {recipeError && (
                  <p id="recipe-error" className="field-error form-wide" role="alert">
                    {recipeError}
                  </p>
                )}
              </form>
            )}
          </section>
        </div>

        <aside className="card" aria-labelledby="hpp-title">
          <h2 id="hpp-title" className="muted small">
            Perkiraan HPP
          </h2>
          <p className="kpi-value">{rp(hpp)}</p>
          <hr />
          <p className="row-between">
            <span className="muted">Harga jual</span>
            <span>{rp(menu.price)}</span>
          </p>
          <p className="row-between">
            <span className="muted">Laba kotor / porsi</span>
            <span>{rp(menu.price - hpp)}</span>
          </p>
        </aside>
      </div>
    </>
  );
}
