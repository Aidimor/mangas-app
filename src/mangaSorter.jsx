import React, { useState } from "react";

export default function MangaSorter({ mangaList, onSortChange }) {
    const [currentSort, setCurrentSort] = useState("default");

    const handleSortChange = (e) => {
        const sortType = e.target.value;
        setCurrentSort(sortType);

        // Creamos una copia de la lista para no mutar el estado original directamente
        let sorted = [...mangaList];

        switch (sortType) {
            case "alphabetical":
                sorted.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
                break;
            case "tomos-desc":
                sorted.sort((a, b) => (b.tomos || 0) - (a.tomos || 0));
                break;
            case "tomos-asc":
                sorted.sort((a, b) => (a.tomos || 0) - (b.tomos || 0));
                break;
            case "spent-desc":
                sorted.sort((a, b) => {
                    const spentA = getTotalSpent(a.prices, a.tomos || 0);
                    const spentB = getTotalSpent(b.prices, b.tomos || 0);
                    return spentB - spentA;
                });
                break;
            default:
                // Si es "default", podemos mantener el orden original o por ID
                sorted.sort((a, b) => a.id - b.id);
                break;
        }

        onSortChange(sorted);
    };

    // Función auxiliar interna para calcular gastos en el ordenamiento
    const getTotalSpent = (prices, totalTomos) => {
        if (!prices) return 0;
        let sum = 0;
        for (let i = 1; i <= totalTomos; i++) {
            const priceStr = prices[i];
            if (priceStr && priceStr.trim() !== "") {
                const num = parseFloat(priceStr);
                if (!isNaN(num)) sum += num;
            }
        }
        return sum;
    };

    return (
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <select 
                className="inputs" 
                value={currentSort} 
                onChange={handleSortChange}
                style={{ 
                    padding: "6px 12px", 
                    backgroundColor: "#111", 
                    color: "#fff", 
                    border: "1px solid #333", 
                    borderRadius: "8px", 
                    cursor: "pointer", 
                    fontSize: "13px" 
                }}
            >
                <option value="default">🗂️ Orden por defecto</option>
                <option value="alphabetical">🔤 Orden Alfabético (A-Z)</option>
                <option value="tomos-desc">📚 Más Tomos a Menos</option>
                <option value="tomos-asc">📖 Menos Tomos a Más</option>
                <option value="spent-desc">💰 Mayor Gasto</option>
            </select>
        </div>
    );
}