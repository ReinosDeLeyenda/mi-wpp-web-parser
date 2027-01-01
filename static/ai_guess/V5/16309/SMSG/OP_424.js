window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_424", {
  opcode: "OP_424",
  guessedName: "SMSG_GMRESPONSE_STATUS_UPDATE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Get survey", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_GMRESPONSE_STATUS_UPDATE [424 / 0x01A8] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
