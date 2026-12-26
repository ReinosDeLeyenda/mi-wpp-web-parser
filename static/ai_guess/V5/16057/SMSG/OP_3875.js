window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3875", {
  opcode: "OP_3875",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_3875", hex: "0x0F23",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_3875" || op === "3875" || op === "0x0F23"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [["Total Size", r.remaining() + " bytes"], ["Header (16B)", r.readBytesHex(Math.min(16, r.remaining()))]];
      if (r.remaining() > 0) rows.push(["Achievement / Criteria Block (64B)", r.readBytesHex(Math.min(64, r.remaining()))]);
      return { title: "OP_3875 [0x0F23 - SMSG All Achievement Data] (V5 / Build 16057)", rows };
    }
  });
})();

});
