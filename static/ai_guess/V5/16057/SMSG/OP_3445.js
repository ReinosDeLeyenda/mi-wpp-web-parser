window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_3445", {
  opcode: "OP_3445",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_3445", hex: "0x0D75",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_3445" || op === "3445" || op === "0x0D75"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["Player GUID (Uint64)", "0x" + r.readUint64().toString(16).toUpperCase()], ["State Flag (Uint8)", r.readUint8()], ["Value / Flags (Uint32)", r.readUint32()]);
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      return { title: "OP_3445 [0x0D75 - Player State] (V5 / Build 16057)", rows };
    }
  });
})();

});
