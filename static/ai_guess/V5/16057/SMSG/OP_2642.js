window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2642", {
  opcode: "OP_2642",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_2642", hex: "0x0A52",
    match: function(op, build, dir) {
      return String(build) === "16057" && dir === "SMSG" && (op === "OP_2642" || op === "2642" || op === "0x0A52");
    },
    parse: function(ctx) {
      const r = ctx.reader, rows = [];
      rows.push(["Value / Flags (Uint32)", r.readUint32()], ["Unit GUID", r.readPackedGuid().str]);
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      else if (r.remaining() > 0) rows.push(["Extra Bytes", r.readBytesHex(r.remaining())]);
      return { title: "OP_2642 [0x0A52 - Unit Short Event] (V5 / Build 16057)", rows };
    }
  });
})();

});
