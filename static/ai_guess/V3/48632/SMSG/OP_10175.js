window.WPP_AI_GUESS.register("V3", "48632", "SMSG", "OP_10175", {
  opcode: "OP_10175", guessedName: "SMSG_COMPLETE_SHIPMENT_RESPONSE",
  parse(bytes) {
    const { readPackedGuid128, readU32 } = window.WPP_AI_GUESS.helpers;
    const fields = new Array();
    if (bytes.length === 0) {
      fields.push(["Payload", "Empty Packet (0 bytes)"]);
    } else {
      const g = readPackedGuid128(bytes, 0);
      if (g && g.offset <= bytes.length && (bytes[0] & 0x0F) !== 0 && bytes.length >= 6) {
        fields.push(["Primary GUID (128-bit)", g.formatted]);
      }
      if (bytes.length >= 4) {
        const u0 = readU32(bytes, 0);
        fields.push(["First Uint32", `${u0} (0x${u0.toString(16).toUpperCase().padStart(8, "0")})`]);
      }
      const txt = (new TextDecoder("latin1").decode(bytes).match(/[A-Za-z0-9_<>#\- ]{4,40}/g) || []).join(" | ");
      if (txt) fields.push(["ASCII Text", txt]);
    }
    return { title: "SMSG_COMPLETE_SHIPMENT_RESPONSE [10175] (V3 / Build 48632)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});