window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3354", {
  opcode: "OP_3354",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_3354", hex: "0x0D1A",
    match: function(op, build, dir) {
      return String(build) === "16057" && dir === "SMSG" && (op === "OP_3354" || op === "3354" || op === "0x0D1A");
    },
    parse: function(ctx) {
      const r = ctx.reader, rows = [];
      rows.push(["Source GUID", r.readPackedGuid().str]);
      const count = r.readUint32();
      rows.push(["Entry Count", count]);
      for (let i = 0; i < count && r.remaining() >= 5; i++) {
        rows.push([`[${i}] Target GUID`, r.readPackedGuid().str], [`[${i}] Spell / Value`, r.readUint32()]);
      }
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      else if (r.remaining() > 0) rows.push(["Extra Bytes", r.readBytesHex(r.remaining())]);
      return { title: "OP_3354 [0x0D1A - Target Spell List] (V5 / Build 16057)", rows };
    }
  });
})();

});
