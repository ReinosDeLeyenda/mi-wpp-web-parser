window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_2564", {
  opcode: "OP_2564",
  guessedName: "SMSG_GMRESPONSE_STATUS_UPDATE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Get survey", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_GMRESPONSE_STATUS_UPDATE [2564 / 0x0A04] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
