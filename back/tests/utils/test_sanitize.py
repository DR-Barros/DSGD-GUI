import pytest
from utils.sanitize import sanitize_json
import numpy as np
import pandas as pd

def test_sanitize_json_numpy_types():
    data = {
        "int": np.int64(42),
        "float": np.float32(3.14),
        "list": [np.int32(1), np.float64(2.71)],
        "dict": {"nested_int": np.int16(7)},
        "normal": "string",
        "nan": np.nan,
        "inf": np.inf,
        "numpy array": np.array([1, 2, 3]),
        "pandas series": pd.Series([4, 5, 6]),
        "dataframe": pd.DataFrame({"a": [7, 8], "b": [9, 10]})
    }
    sanitized = sanitize_json(data)
    assert sanitized["int"] == 42
    assert isinstance(sanitized["int"], int)
    assert round(sanitized["float"], 2) == 3.14
    assert isinstance(sanitized["float"], float)
    assert sanitized["list"][0] == 1
    assert isinstance(sanitized["list"][0], int)
    assert round(sanitized["list"][1], 2) == 2.71
    assert isinstance(sanitized["list"][1], float)
    assert all(isinstance(i, (int, float)) for i in sanitized["list"])
    assert sanitized["dict"]["nested_int"] == 7
    assert isinstance(sanitized["dict"]["nested_int"], int)
    assert sanitized["normal"] == "string"
    assert isinstance(sanitized["normal"], str)
    assert sanitized["nan"] is None
    assert sanitized["inf"] is None
    assert sanitized["numpy array"] == [1, 2, 3]
    assert all(isinstance(i, int) for i in sanitized["numpy array"])
    assert sanitized["pandas series"] == [4, 5, 6]
    assert all(isinstance(i, int) for i in sanitized["pandas series"])
    assert sanitized["dataframe"] == [{"a": 7, "b": 9}, {"a": 8, "b": 10}]
    for row in sanitized["dataframe"]:
        assert all(isinstance(v, int) for v in row.values())