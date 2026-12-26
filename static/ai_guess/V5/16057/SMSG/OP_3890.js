window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3890", {
  opcode: "OP_3890",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_3890", hex: "0x0F32",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_3890" || op === "3890" || op === "0x0F32"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [["Bitpacked Header (16B)", r.readBytesHex(16)], ["Guild / Value 1 (Uint32)", r.readUint32()], ["Value 2 (Uint32)", r.readUint32()]];
      if (r.remaining() > 0) rows.push(["Remaining (" + r.remaining() + "B)", r.readBytesHex(r.remaining())]);
      return { title: "OP_3890 [0x0F32 - SMSG Guild/Roster Event] (V5 / Build 16057)", rows };
    }
  });
})();

});
