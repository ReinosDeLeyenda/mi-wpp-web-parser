window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3047", {
  opcode: "OP_3047",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_3047", hex: "0x0BE7",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_3047" || op === "3047" || op === "0x0BE7"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["Total Payload Size", r.remaining() + " bytes"], ["Header (16B)", r.readBytesHex(Math.min(16, r.remaining()))]);
      if (r.remaining() > 0) rows.push(["Sample Data (64B)", r.readBytesHex(Math.min(64, r.remaining()))]);
      return { title: "OP_3047 [0x0BE7 - SMSG Bulk/Achievement Data] (V5 / Build 16057)", rows };
    }
  });
})();

});
