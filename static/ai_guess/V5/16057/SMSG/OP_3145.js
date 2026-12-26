window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3145", {
  opcode: "OP_3145",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_3145", hex: "0x0C49",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_3145" || op === "3145" || op === "0x0C49"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [["Bitpacked Header (16B)", r.readBytesHex(16)], ["Value 1 (Uint32)", r.readUint32()], ["Value 2 (Uint32)", r.readUint32()]];
      if (r.remaining() > 0) rows.push(["Trailing (" + r.remaining() + "B)", r.readBytesHex(r.remaining())]);
      return { title: "OP_3145 [0x0C49 - SMSG Unit/Combat State] (V5 / Build 16057)", rows };
    }
  });
})();

});
