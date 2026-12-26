window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2916", {
  opcode: "OP_2916",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_2916", hex: "0x0B64",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_2916" || op === "2916" || op === "0x0B64"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [["Total Size", r.remaining() + " bytes"], ["Header (16B)", r.readBytesHex(Math.min(16, r.remaining()))]];
      if (r.remaining() > 0) rows.push(["Exploration / Map Mask Sample (64B)", r.readBytesHex(Math.min(64, r.remaining()))]);
      return { title: "OP_2916 [0x0B64 - SMSG World/Quest Bulk Update] (V5 / Build 16057)", rows };
    }
  });
})();

});
