window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_673", {
  opcode: "OP_673",
  guessedName: "SMSG_RECEIVED_MAIL",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Time left", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    return {
      title: "SMSG_RECEIVED_MAIL [673 / 0x02A1] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
