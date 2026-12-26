window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3835", {
  opcode: "OP_3835",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_3835", hex: "0x0EFB",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_3835" || op === "3835" || op === "0x0EFB"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [["Target GUID", r.readPackedGuid().str]];
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      else if (r.remaining() > 0) rows.push(["Extra Bytes", r.readBytesHex(r.remaining())]);
      return { title: "OP_3835 [0x0EFB - SMSG Unit GUID Event] (V5 / Build 16057)", rows };
    }
  });
})();

});
