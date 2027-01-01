window.WPP_AI_GUESS.register("V4", "13329", "SMSG", "OP_1404", {
  opcode: "OP_1404",
  guessedName: "SMSG_GMRESPONSE_STATUS_UPDATE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Get survey", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_GMRESPONSE_STATUS_UPDATE [1404 / 0x057C] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
