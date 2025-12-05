import ValidateRule from "./ValidateRule";
import type { Dataset } from "../../../types/dataset";
import { useEffect, useState } from "react";
import { Alert, Button, Modal, Snackbar } from "@mui/material";
import { Bar } from "react-chartjs-2";
import RuleEditor from "./RuleEditor";


type HistogramBin = {
  bin: string | number;
  count: number;
};

type RuleItem = {
    mass: number[];
    labels: any;
    parsedRule: any;
};

interface ManualRuleProps {
    datasetStats: any[];
    setEncodedRules: React.Dispatch<
            React.SetStateAction<RuleItem[]>
        >;
    useMassWeights: boolean;
    Dataset: Dataset | null;
    columnsEncoder: Record<string, Record<string, number>>;
    t: (key: string) => string;
    idx: string;
}

export default function ManualRule(
    { datasetStats, setEncodedRules, useMassWeights, Dataset,t, columnsEncoder, idx}: ManualRuleProps
) {
    const [newRule, setNewRule] = useState<RuleItem>({
        mass: [],
        labels: "",
        parsedRule: "",
    });
    const [open, setOpen] = useState(false);
    const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; type: "success" | "error" }>({
        open: false,
        message: "",
        type: "success"
    });

    useEffect(() => {
        //relleamos mass con el numero de clases más uno (para el no asignado)
        let n_classes = Dataset ? Dataset.n_classes : 0;
        let mass = Math.round(0.2 / (n_classes + 1) * 1000) / 1000; //redondeamos a 3 decimales
        //agregamos mass nClasses veces y por ultimo agregamos el valor necesario para que la suma sea 1
        let newMass = Array(n_classes).fill(mass);
        let sumMass = newMass.reduce((a, b) => a + b, 0);
        newMass.push(Math.round((1 - sumMass) * 1000) / 1000);
        setNewRule((prev) => ({ ...prev, mass: newMass }));
    }, [Dataset, open]);

    const saveRule = () => {
        if (newRule.labels.trim() === "") {
            setSnackbar({ open: true, message: t("experiment.ruleLabelRequired"), type: "error" });
            return;
        }
        if (newRule.parsedRule.trim() === "") {
            setSnackbar({ open: true, message: t("experiment.ruleContentRequired"), type: "error" });
            return;
        }
        //validate mass weights sum to 1 if useMassWeights is true
        if (useMassWeights) {
            const sum = newRule.mass.reduce((a, b) => a + b, 0);
            if (Math.abs(sum - 1) >= 1e-6) {
                setSnackbar({ open: true, message: t("experiment.massWeightsMustSumToOne"), type: "error" });
                return;
            }
        }
        setEncodedRules((prev) => [...prev, newRule]);
        setSnackbar({ open: true, message: t("experiment.ruleSaved"), type: "success" });
        //reset rule
        setNewRule({
            mass: Dataset ? Array(Dataset.n_classes + 1).fill(0) : [],
            labels: "",
            parsedRule: "",
        });
        setOpen(false);
    }

    return (
        <>
            <Button
                onClick={() => setOpen(true)}
            >
                {t("experiment.addManualRule")}
            </Button>
            <Modal
                open={open}
                onClose={() => setOpen(false)}
            >
                <div style={{
                    padding: "20px",
                    backgroundColor: "#f5f5f5",
                    borderRadius: "8px",
                    boxShadow: "0 2px 10px rgba(0, 0, 0, 0.1)",
                    height: "calc(90vh - 40px)",
                    overflowY: "auto",
                    width: "90vw",
                    margin: "5vh auto",
                    position: "relative",
                }}>
                    <div style={{display: "flex", flexDirection: "row", gap: "20px", overflowX: "scroll" }}>      
                    {Dataset ? Dataset.columns.filter(col => col !== Dataset.target_column).map((i) => {
                        const stats = datasetStats[0].find((s: any) => s.column == i);
                        return stats ? (
                        <div
                            key={i}
                            style={{
                            fontSize: 10,
                            color: "#666",
                            maxHeight: "200px",
                            }}
                        >
                            <h4 style={{ margin: "5px 0" }}>{i}</h4>
                            <p style={{ margin: 0, lineHeight: 1.3 }}>
                            {t("datasets.nulls")}: {stats.nulls} ({stats.nullPercent.toFixed(2)}%)
                            </p>
                            <p style={{ margin: 0, lineHeight: 1.3 }}>
                            {t("datasets.unique")}: {stats.uniqueCount}
                            </p>
                            {stats.min !== undefined && stats.min !== null && (
                            <>
                                <p style={{ margin: 0, lineHeight: 1.3 }}>
                                {t("datasets.min")}: {Number(stats.min).toFixed(2)}
                                </p>
                                <p style={{ margin: 0, lineHeight: 1.3 }}>
                                {t("datasets.max")}: {Number(stats.max).toFixed(2)}
                                </p>
                                <p style={{ margin: 0, lineHeight: 1.3 }}>
                                {t("datasets.mean")}: {Number(stats.mean).toFixed(2)}
                                </p>
                            </>
                            )}
                            {columnsEncoder[i] ? (
                            <div style={{ marginTop: 4 }}>
                                <p style={{ margin: 0, lineHeight: 1.3 }}>{t("datasets.encoding")}</p>
                                <ul style={{ margin: 0, paddingLeft: "20px", height: stats.histogram && stats.histogram.length > 0 ? "50px" : "100px", overflowY: "auto", scrollbarWidth: "thin", scrollbarColor: "#ccc transparent" }}>
                                {Object.entries(columnsEncoder[i]).map(([key, val]) => (
                                    <li key={key} style={{ margin: 0, lineHeight: 1.3 }}>{`${key}: ${val}`}</li>
                                ))}
                                </ul>
                            </div>
                            ) : null}
                            {stats.histogram && stats.histogram.length > 0 && (
                            <div style={{ width: "100px", height: "80px", marginTop: 4 }}>
                                <Bar
                                data={{
                                    labels: stats.histogram.map((h: HistogramBin) => h.bin),
                                    datasets: [
                                    {
                                        data: stats.histogram.map(
                                        (h: HistogramBin) => h.count
                                        ),
                                        backgroundColor: "rgba(75, 192, 192, 0.6)",
                                    },
                                    ],
                                }}
                                options={{
                                    responsive: true,
                                    maintainAspectRatio: false,
                                    plugins: { legend: { display: false } },
                                    scales: {
                                    x: { ticks: { display: false } },
                                    y: { ticks: { display: false } },
                                    },
                                }}
                                />
                            </div>
                            )}
                            {/* si la columna esta en columnsEncoder mostramos la info */}
                        </div>
                        ) : null;
                    }) : (
                        <div>No dataset selected</div>
                    )}
                    </div>
                    <RuleEditor
                        columns={Dataset ? Dataset.columns.filter(col => col !== Dataset.target_column) : []}
                        label={newRule.labels}
                        updateLabel={(l: any) => setNewRule({ ...newRule, labels: l })}
                        rule={newRule.parsedRule}
                        updateRule={(r: string) => setNewRule({ ...newRule, parsedRule: r })}
                        setSnackbar={setSnackbar}
                    />
                    {useMassWeights && (
                        <div style={{ marginTop: "20px" }}>
                            <h3>{t("experiment.massWeights")}</h3>
                            <div style={{ display: "flex", flexDirection: "row", gap: "10px", flexWrap: "wrap" }}>
                                {newRule.mass.map((m, idx) => (
                                    <div key={idx} style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                                        <label>{t("experiment.class")} {idx}</label>
                                        <input
                                            type="number"
                                            step="0.001"
                                            min="0"
                                            max="1"
                                            value={m}
                                            onChange={(e) => {
                                                const val = parseFloat(e.target.value);
                                                setNewRule((prev) => {
                                                    const updatedMass = [...prev.mass];
                                                    updatedMass[idx] = isNaN(val) ? 0 : val;
                                                    return { ...prev, mass: updatedMass };
                                                });
                                            }}
                                            style={{ width: "60px" }}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    <ValidateRule
                        rule={newRule.parsedRule}
                        mass={newRule.mass}
                        columns={Dataset ? Dataset.columns.filter(col => col !== Dataset.target_column) : []}
                        id={idx}
                        t={t}
                        useMassWeights={useMassWeights}
                    />
                    <div style={{ marginTop: "20px", display: "flex", gap: "10px" }}>
                        <Button variant="contained" color="primary" onClick={saveRule}>
                            {t("experiment.saveRule")}
                        </Button>
                        <Button variant="outlined" color="secondary" onClick={() => setOpen(false)}>
                            {t("experiment.cancel")}
                        </Button>
                    </div>
                </div>
            </Modal>
            <Snackbar
                open={snackbar.open}
                autoHideDuration={5000}
                onClose={(_, reason) => {
                    if (reason === "clickaway") return;
                    setSnackbar({ open: false, message: "", type: "success" });
                }}
                anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
                >
                <Alert
                    onClose={() => setSnackbar({ open: false, message: "", type: "success" })}
                    severity={snackbar.type}
                    sx={{ width: "100%" }}
                >
                    {snackbar.message}
                </Alert>
            </Snackbar>
        </>
    );
}