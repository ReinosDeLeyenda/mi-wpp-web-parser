window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2798", {
  opcode: "OP_2798",
  parse(bytes) (function() {
  window.registerAiGuessParser({
    build: "16057", dir: "SMSG", opcode: "OP_2798", hex: "0x0AEE",
    match: (op, b, d) => String(b) === "16057" && d === "SMSG" && (op === "OP_2798" || op === "2798" || op === "0x0AEE"),
    parse: (ctx) => {
      const r = ctx.reader, rows = [];
      rows.push(["Header / Flags (8B)", r.readBytesHex(8)], ["GUID / Data (8B)", r.readBytesHex(8)], ["Field 1 (Uint32)", r.readUint32()], ["Field 2 (Uint32)", r.readUint32()]);
      if (r.remaining() > 0) rows.push(["Remaining Payload (" + r.remaining() + "B)", r.readBytesHex(r.remaining())]);
      return { title: "OP_2798 [0x0AEE - Guild/Roster Update] (V5 / Build 16057)", rows };
    }
  });
})();

});
