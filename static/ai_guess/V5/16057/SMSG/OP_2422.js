window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2422", {
  opcode: "OP_2422",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_2422", hex: "0x0976",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_2422" || op === "2422" || op === "0x0976"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [["Unit / Creature GUID", r.readPackedGuid().str], ["Status / Type (Uint32)", r.readUint32()]];
      if (r.remaining() === 4) rows.push(["Server Trailer", "0x" + r.readUint32().toString(16).toUpperCase().padStart(8, "0")]);
      else if (r.remaining() > 0) rows.push(["Extra Bytes", r.readBytesHex(r.remaining())]);
      return { title: "OP_2422 [0x0976 - SMSG Unit State Short] (V5 / Build 16057)", rows };
    }
  });
})();

});
