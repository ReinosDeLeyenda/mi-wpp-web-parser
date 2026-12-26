window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2455", {
  opcode: "OP_2455",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "CMSG", opcode: "OP_2455", hex: "0x0997",
    match: (op, b, d) => String(b) === "16057" && d === "CMSG" && (op === "OP_2455" || op === "2455" || op === "0x0997"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["NPC / Unit GUID (Uint64)", "0x" + r.readUint64().toString(16).toUpperCase()], ["Item / Entry ID (Uint32)", r.readUint32()], ["Slot / Index (Uint32)", r.readUint32()], ["Count / Flags (Uint32)", r.readUint32()]);
      return { title: "OP_2455 [0x0997 - CMSG Vendor/Trainer Action] (V5 / Build 16057)", rows };
    }
  });
})();

});
