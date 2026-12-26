window.WPP_AI_GUESS.register("V5", "16057", "CMSG", "OP_2321", {
  opcode: "OP_2321",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "CMSG", opcode: "OP_2321", hex: "0x0911",
    match: function(op, build, dir) {
      return String(build) === "16057" && dir === "CMSG" && (op === "OP_2321" || op === "2321" || op === "0x0911");
    },
    parse: function(ctx) {
      const r = ctx.reader, rows = [];
      rows.push(["Cast Count", r.readUint8()], ["Spell ID", r.readUint32()], ["Misc / Flags (Uint32)", r.readUint32()], ["Target Flags", "0x" + r.readUint32().toString(16).toUpperCase()]);
      if (r.remaining() >= 1) rows.push(["Target GUID", r.readPackedGuid().str]);
      if (r.remaining() > 0) rows.push(["Extra Bytes", r.readBytesHex(r.remaining())]);
      return { title: "OP_2321 [0x0911 - CMSG Cast Spell] (V5 / Build 16057)", rows };
    }
  });
})();

});
