window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_96", {
  opcode: "OP_96",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "CMSG", opcode: "OP_96", hex: "0x0060",
    match: (op, b, d) => String(b) === "16057" && d === "CMSG" && (op === "OP_96" || op === "96" || op === "0x0060"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["Value / ID (Uint32)", r.readUint32()]);
      if (r.remaining() >= 1) rows.push(["Flag Byte", "0x" + r.readUint8().toString(16).toUpperCase()]);
      return { title: "OP_96 [0x0060 - CMSG Short Action] (V5 / Build 16057)", rows };
    }
  });
})();

});
