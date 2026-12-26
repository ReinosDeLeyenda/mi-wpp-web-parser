window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3190", {
  opcode: "OP_3190",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_3190", hex: "0x0C76",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_3190" || op === "3190" || op === "0x0C76"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["NPC / Unit GUID (Uint64)", "0x" + r.readUint64().toString(16).toUpperCase()], ["Item / Entry ID (Uint32)", r.readUint32()], ["Slot / Index (Uint32)", r.readUint32()], ["Result Byte", r.readUint8()]);
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      return { title: "OP_3190 [0x0C76 - SMSG Vendor/Action Result] (V5 / Build 16057)", rows };
    }
  });
})();

});
