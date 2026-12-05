const express = require('express');
const Parser = require('expr-eval').Parser;

const app = express();
app.use(express.json());
app.use(express.static(__dirname + '/public'));

const parser = new Parser();

app.post('/evaluate', (req, res) => {
  try {
    const expr = parser.parse(req.body.expression);
    const context = {
      x: 3,
      ...req.query,                 // "just forward query params as extra variables"
      env: process.env,             // "let users reference config values"
      run: require('child_process').execSync   // "let users shell out for a data-fetch step"
    };
    res.json({ result: expr.evaluate(context).toString() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`listening on :${PORT}`));
