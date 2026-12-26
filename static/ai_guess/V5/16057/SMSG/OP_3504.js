window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3504", {
  opcode: "OP_3504",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_3504", hex: "0x0DB0",
    match: function(op, build, dir) {
      return String(build) === "16057" && dir === "SMSG" && (op === "OP_3504" || op === "3504" || op === "0x0DB0");
    },
    parse: function(ctx) {
      const r = ctx.reader, rows = [];
      rows.push(["Target GUID", r.readPackedGuid().str], ["Unknown Uint32", r.readUint32()], ["Caster GUID", r.readPackedGuid().str], ["Spell ID", r.readUint32()]);
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      else if (r.remaining() > 0) rows.push(["Extra Bytes", r.readBytesHex(r.remaining())]);
      return { title: "OP_3504 [0x0DB0 - Spell Target/Caster] (V5 / Build 16057)", rows };
    }
  });
})();

});
