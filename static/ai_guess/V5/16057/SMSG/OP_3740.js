window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3740", {
  opcode: "OP_3740",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_3740", hex: "0x0E9C",
    match: function(op, build, dir) {
      return String(build) === "16057" && dir === "SMSG" && (op === "OP_3740" || op === "3740" || op === "0x0E9C");
    },
    parse: function(ctx) {
      const r = ctx.reader, rows = [];
      rows.push(["Bitpacked Header (10B)", r.readBytesHex(Math.min(10, r.remaining()))]);
      if (r.remaining() >= 4) rows.push(["Data Uint32", r.readUint32()]);
      if (r.remaining() > 0) rows.push(["GUID / Trailer Bytes", r.readBytesHex(r.remaining())]);
      return { title: "OP_3740 [0x0E9C - Bitpacked Unit State] (V5 / Build 16057)", rows };
    }
  });
})();

});
