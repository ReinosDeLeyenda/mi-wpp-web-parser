window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2463", {
  opcode: "OP_2463",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "CMSG", opcode: "OP_2463", hex: "0x099F",
    match: (op, b, d) => String(b) === "16057" && d === "CMSG" && (op === "OP_2463" || op === "2463" || op === "0x099F"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["Entry / Slot (Uint32)", r.readUint32()], ["Target GUID (Uint64)", "0x" + r.readUint64().toString(16).toUpperCase()]);
      return { title: "OP_2463 [0x099F - CMSG Interact/Use] (V5 / Build 16057)", rows };
    }
  });
})();

});
