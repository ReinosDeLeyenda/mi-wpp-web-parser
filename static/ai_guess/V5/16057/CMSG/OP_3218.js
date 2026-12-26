window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_3218", {
  opcode: "OP_3218",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "CMSG", opcode: "OP_3218", hex: "0x0C92",
    match: (op, b, d) => String(b) === "16057" && d === "CMSG" && (op === "OP_3218" || op === "3218" || op === "0x0C92"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["Entry / ID (Uint32)", r.readUint32()], ["Param / GUID Low (Uint32)", r.readUint32()]);
      return { title: "OP_3218 [0x0C92 - CMSG Query/Action] (V5 / Build 16057)", rows };
    }
  });
})();

});
