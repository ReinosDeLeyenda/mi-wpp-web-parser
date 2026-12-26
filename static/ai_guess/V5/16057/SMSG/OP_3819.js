window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3819", {
  opcode: "OP_3819",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_3819", hex: "0x0EEB",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_3819" || op === "3819" || op === "0x0EEB"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["Header / Flags (8B)", r.readBytesHex(8)], ["GUID / Data (8B)", r.readBytesHex(8)]);
      if (r.remaining() > 0) rows.push(["Remaining (" + r.remaining() + "B)", r.readBytesHex(r.remaining())]);
      return { title: "OP_3819 [0x0EEB - SMSG Guild/Social Event] (V5 / Build 16057)", rows };
    }
  });
})();

});
