window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2469", {
  opcode: "OP_2469",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_2469", hex: "0x09A5",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_2469" || op === "2469" || op === "0x09A5"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [["Status / Flags (Uint16)", r.readUint16()]];
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      return { title: "OP_2469 [0x09A5 - SMSG Short Status] (V5 / Build 16057)", rows };
    }
  });
})();

});
