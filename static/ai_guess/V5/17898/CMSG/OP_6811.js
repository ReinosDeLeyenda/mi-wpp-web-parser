window.WPP_AI_GUESS.register("V5", "17898", "CMSG", "OP_6811", {
  opcode: "OP_6811",
  guessedName: "CMSG_DF_SET_ROLES",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["RolesDesired", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    if (off + 1 > bytes.length) return null;
    fields.push(["PartyIndex", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_DF_SET_ROLES [6811 / 0x1A9B] (V5 / Build 17898 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
