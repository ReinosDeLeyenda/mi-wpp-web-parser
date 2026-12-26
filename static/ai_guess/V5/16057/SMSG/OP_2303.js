window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2303", {
  opcode: "OP_2303",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_2303", hex: "0x08FF",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_2303" || op === "2303" || op === "0x08FF"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["Total Payload Size", r.remaining() + " bytes"], ["Header (16B)", r.readBytesHex(Math.min(16, r.remaining()))]);
      if (r.remaining() > 0) rows.push(["Talent / Specialization Data", r.readBytesHex(Math.min(64, r.remaining())) + (r.remaining() > 64 ? " ... (+" + (r.remaining() - 64) + "B)" : "")]);
      return { title: "OP_2303 [0x08FF - SMSG Update Talent Data] (V5 / Build 16057)", rows };
    }
  });
})();

});
