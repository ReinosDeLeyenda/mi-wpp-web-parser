window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3128", {
  opcode: "OP_3128",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_3128", hex: "0x0C38",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_3128" || op === "3128" || op === "0x0C38"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["Result / ID (Uint32)", r.readUint32()], ["Value (Uint32)", r.readUint32()]);
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      return { title: "OP_3128 [0x0C38 - SMSG Status/Result] (V5 / Build 16057)", rows };
    }
  });
})();

});
