window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2199", {
  opcode: "OP_2199",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_2199", hex: "0x0897",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_2199" || op === "2199" || op === "0x0897"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [["Count / Flag (Uint8)", r.readUint8()], ["Value 1 (Uint32)", r.readUint32()], ["Value 2 (Uint32)", r.readUint32()], ["Value 3 (Uint16)", r.readUint16()]];
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      return { title: "OP_2199 [0x0897 - SMSG Short Notification] (V5 / Build 16057)", rows };
    }
  });
})();

});
