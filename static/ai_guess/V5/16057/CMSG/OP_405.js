window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_405", {
  opcode: "OP_405",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "CMSG", opcode: "OP_405", hex: "0x0195",
    match: (op, b, d) => String(b) === "16057" && d === "CMSG" && (op === "OP_405" || op === "405" || op === "0x0195"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["Action / Index (Uint32)", r.readUint32()], ["Value / LowGUID (Uint32)", r.readUint32()]);
      return { title: "OP_405 [0x0195 - CMSG Action/Slot] (V5 / Build 16057)", rows };
    }
  });
})();

});
