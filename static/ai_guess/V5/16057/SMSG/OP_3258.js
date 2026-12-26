window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3258", {
  opcode: "OP_3258",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_3258", hex: "0x0CBA",
    match: function(op, build, dir) {
      return String(build) === "16057" && dir === "SMSG" && (op === "OP_3258" || op === "3258" || op === "0x0CBA");
    },
    parse: function(ctx) {
      const r = ctx.reader, rows = [];
      rows.push(["Unit GUID", r.readPackedGuid().str], ["State Value (Uint32)", r.readUint32()]);
      if (r.remaining() >= 4) rows.push(["Extra Uint32", r.readUint32()]);
      if (r.remaining() > 0) rows.push(["Remaining Bytes", r.readBytesHex(r.remaining())]);
      return { title: "OP_3258 [0x0CBA - Unit State] (V5 / Build 16057)", rows };
    }
  });
})();

});
