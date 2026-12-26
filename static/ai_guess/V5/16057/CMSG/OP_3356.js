window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3356", {
  opcode: "OP_3356",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "CMSG", opcode: "OP_3356", hex: "0x0D1C",
    match: (op, b, d) => String(b) === "16057" && d === "CMSG" && (op === "OP_3356" || op === "3356" || op === "0x0D1C"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["Entry / Quest ID (Uint32)", r.readUint32()], ["Target GUID (Uint64)", "0x" + r.readUint64().toString(16).toUpperCase()]);
      return { title: "OP_3356 [0x0D1C - CMSG Object/Quest Query] (V5 / Build 16057)", rows };
    }
  });
})();

});
