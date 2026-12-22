# Run the saved export decision with pytest

From the repository root, create an environment with `python -m venv .venv`.
Activate it with `source .venv/bin/activate` on Unix or
`.venv\Scripts\Activate.ps1` in PowerShell.

```sh
python -m pip install pytest
python -m pytest -v examples/python
```

The test reads the [original cases](../../skills/clarify-by-example/examples/export.json)
relative to its own location. Each case checks the full ordered list.
Try slicing the result to `[(page - 1) * size : page * size]` in a scratch copy.
Page two returns only `[4]` and loses the first two matches. Remove the slice
and rerun to see all four cases pass.
